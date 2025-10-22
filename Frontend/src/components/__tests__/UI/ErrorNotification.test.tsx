import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ErrorNotification } from '../../UI/ErrorNotification'
import type { ErrorInfo } from '../../../utils/errorHandler'

describe('ErrorNotification', () => {
  const mockErrorInfo: ErrorInfo = {
    type: 'error',
    title: 'Test Error',
    message: 'Test error message'
  }

  it('renders error message correctly', () => {
    const { getByText, getByRole } = render(<ErrorNotification errorInfo={mockErrorInfo} onClose={vi.fn()} />)

    expect(getByText('Test Error')).toBeInTheDocument()
    expect(getByText('Test error message')).toBeInTheDocument()
    expect(getByRole('button')).toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup()
    const onCloseMock = vi.fn()

    const { getByRole } = render(<ErrorNotification errorInfo={mockErrorInfo} onClose={onCloseMock} />)

    const closeButton = getByRole('button')
    await user.click(closeButton)

    expect(onCloseMock).toHaveBeenCalledTimes(1)
  })

  it('applies correct styling classes for error type', () => {
    const { getByText } = render(<ErrorNotification errorInfo={mockErrorInfo} onClose={vi.fn()} />)

    const titleElement = getByText('Test Error')
    expect(titleElement).toHaveClass('text-red-800')
  })

  it('does not render when errorInfo is null', () => {
    const { queryByText } = render(<ErrorNotification errorInfo={null} onClose={vi.fn()} />)

    expect(queryByText('Test Error')).not.toBeInTheDocument()
  })

  it('renders warning type correctly', () => {
    const warningInfo: ErrorInfo = {
      type: 'warning',
      title: 'Warning',
      message: 'This is a warning'
    }

    const { getByText } = render(<ErrorNotification errorInfo={warningInfo} onClose={vi.fn()} />)

    const titleElement = getByText('Warning')
    expect(titleElement).toHaveClass('text-yellow-800')
  })
})
